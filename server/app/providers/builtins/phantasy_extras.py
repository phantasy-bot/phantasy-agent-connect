from typing import Any, Dict, List, Optional
import httpx
from app.providers.base import Action, Provider


class _HttpAction(Action):
    def __init__(
        self,
        action_id: str,
        name: str,
        description: str,
        method: str,
        path_template: str,
        input_schema: Dict[str, Any],
        category: str = "General",
        default_base_url: str = "",
        path_params: Optional[List[str]] = None,
        extra_headers: Optional[Dict[str, str]] = None,
    ):
        super().__init__(
            id=action_id,
            name=name,
            description=description,
            input_schema=input_schema,
            category=category,
        )
        self._method = method
        self._path_template = path_template
        self._default_base_url = default_base_url
        self._path_params = set(path_params or [])
        self._extra_headers = extra_headers or {}

    async def execute(
        self,
        input_data: Dict[str, Any],
        credential: Optional[Dict[str, Any]],
        client: httpx.AsyncClient,
    ) -> Dict[str, Any]:
        cred = credential or {}
        token = cred.get("apiKey") or cred.get("accessToken") or ""
        base_url = (cred.get("baseUrl") or self._default_base_url).rstrip("/")
        path = self._path_template.format(**input_data)
        url = path if path.startswith("http") else f"{base_url}{path}"
        headers = {**self._extra_headers}
        if token:
            headers["Authorization"] = f"Bearer {token}"

        payload = {k: v for k, v in input_data.items() if k not in self._path_params}
        if self._method == "GET":
            res = await client.get(url, headers=headers, params=payload or None)
        elif self._method == "PATCH":
            res = await client.patch(url, headers=headers, json=payload)
        else:
            res = await client.post(url, headers=headers, json=payload)
        res.raise_for_status()
        return res.json() if res.content else {"ok": True}


class _ThreadsPublishAction(Action):
    """Two-step Threads container creation + publish."""

    def __init__(self, is_reply: bool = False):
        super().__init__(
            id="threads.reply" if is_reply else "threads.create_post",
            name="Reply to Thread" if is_reply else "Create Threads Post",
            description=(
                "Publish a reply to an existing Threads post."
                if is_reply
                else "Create and publish a text or media post on Threads (Meta)."
            ),
            input_schema={
                "type": "object",
                "properties": {
                    "text": {"type": "string", "description": "Post or reply text"},
                    **(
                        {"reply_to_id": {"type": "string", "description": "Parent Threads media ID"}}
                        if is_reply
                        else {}
                    ),
                },
                "required": ["text", *(["reply_to_id"] if is_reply else [])],
            },
            category="Posts",
        )
        self._is_reply = is_reply

    async def execute(
        self,
        input_data: Dict[str, Any],
        credential: Optional[Dict[str, Any]],
        client: httpx.AsyncClient,
    ) -> Dict[str, Any]:
        token = (credential or {}).get("accessToken") or (credential or {}).get("apiKey") or ""
        headers = {"Authorization": f"Bearer {token}"} if token else {}
        create_params: Dict[str, Any] = {
            "media_type": "TEXT",
            "text": input_data["text"],
        }
        if self._is_reply and input_data.get("reply_to_id"):
            create_params["reply_to_id"] = input_data["reply_to_id"]
        create_res = await client.post(
            "https://graph.threads.net/v1.0/me/threads",
            headers=headers,
            params=create_params,
        )
        create_res.raise_for_status()
        creation_id = create_res.json().get("id")
        pub_res = await client.post(
            "https://graph.threads.net/v1.0/me/threads_publish",
            headers=headers,
            params={"creation_id": creation_id},
        )
        pub_res.raise_for_status()
        return pub_res.json() if pub_res.content else {"ok": True, "id": creation_id}


class FanvueProvider(Provider):
    def __init__(self):
        super().__init__(
            service="fanvue",
            display_name="Fanvue",
            category="Social & Creator",
            auth_types=["api_key"],
            description="Automate creator messaging, posts, and subscriber workflows on Fanvue.",
            homepage_url="https://fanvue.com",
            base_url="https://api.fanvue.com",
        )
        base = "https://api.fanvue.com"
        self.register_action(
            _HttpAction(
                action_id="fanvue.get_profile",
                name="Get Creator Profile",
                description="Fetch the authenticated Fanvue creator profile.",
                method="GET",
                path_template="/users/me",
                input_schema={"type": "object", "properties": {}},
                category="Users",
                default_base_url=base,
            )
        )
        self.register_action(
            _HttpAction(
                action_id="fanvue.list_chats",
                name="List Chats",
                description="List recent Fanvue subscriber chats.",
                method="GET",
                path_template="/chats",
                input_schema={"type": "object", "properties": {}},
                category="Messaging",
                default_base_url=base,
            )
        )
        self.register_action(
            _HttpAction(
                action_id="fanvue.get_chat_messages",
                name="Get Chat Messages",
                description="Fetch messages in a Fanvue chat with a subscriber.",
                method="GET",
                path_template="/chats/{userUuid}/messages",
                input_schema={
                    "type": "object",
                    "properties": {"userUuid": {"type": "string", "description": "Subscriber UUID"}},
                    "required": ["userUuid"],
                },
                category="Messaging",
                default_base_url=base,
                path_params=["userUuid"],
            )
        )
        self.register_action(
            _HttpAction(
                action_id="fanvue.send_message",
                name="Send Chat Message",
                description="Send a direct message to a Fanvue subscriber.",
                method="POST",
                path_template="/chats/{userUuid}/messages",
                input_schema={
                    "type": "object",
                    "properties": {
                        "userUuid": {"type": "string", "description": "Subscriber UUID"},
                        "text": {"type": "string", "description": "Message text"},
                    },
                    "required": ["userUuid", "text"],
                },
                category="Messaging",
                default_base_url=base,
                path_params=["userUuid"],
            )
        )
        self.register_action(
            _HttpAction(
                action_id="fanvue.list_posts",
                name="List Posts",
                description="List creator posts on Fanvue.",
                method="GET",
                path_template="/posts",
                input_schema={"type": "object", "properties": {}},
                category="Posts",
                default_base_url=base,
            )
        )
        self.register_action(
            _HttpAction(
                action_id="fanvue.create_post",
                name="Create Post",
                description="Publish a new post on Fanvue.",
                method="POST",
                path_template="/posts",
                input_schema={
                    "type": "object",
                    "properties": {
                        "text": {"type": "string", "description": "Post caption/text"},
                        "audience": {"type": "string", "description": "Audience (subscribers or followers)"},
                    },
                    "required": ["text"],
                },
                category="Posts",
                default_base_url=base,
            )
        )
        self.register_action(
            _HttpAction(
                action_id="fanvue.list_subscribers",
                name="List Subscribers",
                description="List active subscribers for the authenticated creator.",
                method="GET",
                path_template="/subscribers",
                input_schema={"type": "object", "properties": {}},
                category="Subscribers",
                default_base_url=base,
            )
        )


class ThreadsProvider(Provider):
    def __init__(self):
        super().__init__(
            service="threads",
            display_name="Threads (Meta)",
            category="Social & Creator",
            auth_types=["oauth2", "api_key"],
            description="Publish posts, read replies, and manage Threads (Meta) profiles.",
            homepage_url="https://threads.net",
            base_url="https://graph.threads.net/v1.0",
        )
        base = "https://graph.threads.net/v1.0"
        self.register_action(
            _HttpAction(
                action_id="threads.get_profile",
                name="Get Threads Profile",
                description="Fetch the authenticated Threads user profile.",
                method="GET",
                path_template="/me?fields=id,username,threads_profile_picture_url,threads_biography",
                input_schema={"type": "object", "properties": {}},
                category="Users",
                default_base_url=base,
            )
        )
        self.register_action(
            _HttpAction(
                action_id="threads.list_posts",
                name="List Threads Posts",
                description="List recent Threads posts for the authenticated user.",
                method="GET",
                path_template="/me/threads?fields=id,text,timestamp,permalink",
                input_schema={"type": "object", "properties": {}},
                category="Posts",
                default_base_url=base,
            )
        )
        self.register_action(_ThreadsPublishAction(is_reply=False))
        self.register_action(
            _HttpAction(
                action_id="threads.list_replies",
                name="List Post Replies",
                description="List replies on a Threads post.",
                method="GET",
                path_template="/{mediaId}/replies?fields=id,text,username,timestamp",
                input_schema={
                    "type": "object",
                    "properties": {"mediaId": {"type": "string", "description": "Threads media ID"}},
                    "required": ["mediaId"],
                },
                category="Posts",
                default_base_url=base,
                path_params=["mediaId"],
            )
        )
        self.register_action(_ThreadsPublishAction(is_reply=True))


class ForgejoProvider(Provider):
    def __init__(self):
        super().__init__(
            service="forgejo",
            display_name="Forgejo",
            category="Developer Tools",
            auth_types=["api_key"],
            description="Manage repositories, issues, and pull requests on self-hosted Forgejo instances.",
            homepage_url="https://forgejo.org",
            base_url="https://codeberg.org/api/v1",
        )
        base = "https://codeberg.org/api/v1"
        self.register_action(
            _HttpAction(
                action_id="forgejo.get_user",
                name="Get Authenticated User",
                description="Fetch the authenticated Forgejo user profile.",
                method="GET",
                path_template="/user",
                input_schema={"type": "object", "properties": {}},
                category="Users",
                default_base_url=base,
            )
        )
        self.register_action(
            _HttpAction(
                action_id="forgejo.list_repos",
                name="List Repositories",
                description="List repositories accessible to the authenticated Forgejo user.",
                method="GET",
                path_template="/user/repos",
                input_schema={"type": "object", "properties": {}},
                category="Repositories",
                default_base_url=base,
            )
        )
        self.register_action(
            _HttpAction(
                action_id="forgejo.list_issues",
                name="List Repository Issues",
                description="List issues for a Forgejo repository.",
                method="GET",
                path_template="/repos/{owner}/{repo}/issues",
                input_schema={
                    "type": "object",
                    "properties": {
                        "owner": {"type": "string", "description": "Repository owner"},
                        "repo": {"type": "string", "description": "Repository name"},
                    },
                    "required": ["owner", "repo"],
                },
                category="Issues",
                default_base_url=base,
                path_params=["owner", "repo"],
            )
        )
        self.register_action(
            _HttpAction(
                action_id="forgejo.create_issue",
                name="Create Issue",
                description="Create a new issue in a Forgejo repository.",
                method="POST",
                path_template="/repos/{owner}/{repo}/issues",
                input_schema={
                    "type": "object",
                    "properties": {
                        "owner": {"type": "string", "description": "Repository owner"},
                        "repo": {"type": "string", "description": "Repository name"},
                        "title": {"type": "string", "description": "Issue title"},
                        "body": {"type": "string", "description": "Issue body"},
                    },
                    "required": ["owner", "repo", "title"],
                },
                category="Issues",
                default_base_url=base,
                path_params=["owner", "repo"],
            )
        )
        self.register_action(
            _HttpAction(
                action_id="forgejo.list_pull_requests",
                name="List Pull Requests",
                description="List pull requests for a Forgejo repository.",
                method="GET",
                path_template="/repos/{owner}/{repo}/pulls",
                input_schema={
                    "type": "object",
                    "properties": {
                        "owner": {"type": "string", "description": "Repository owner"},
                        "repo": {"type": "string", "description": "Repository name"},
                    },
                    "required": ["owner", "repo"],
                },
                category="Pull Requests",
                default_base_url=base,
                path_params=["owner", "repo"],
            )
        )
        self.register_action(
            _HttpAction(
                action_id="forgejo.create_pull_request",
                name="Create Pull Request",
                description="Open a pull request in a Forgejo repository.",
                method="POST",
                path_template="/repos/{owner}/{repo}/pulls",
                input_schema={
                    "type": "object",
                    "properties": {
                        "owner": {"type": "string", "description": "Repository owner"},
                        "repo": {"type": "string", "description": "Repository name"},
                        "title": {"type": "string", "description": "Pull request title"},
                        "head": {"type": "string", "description": "Source branch"},
                        "base": {"type": "string", "description": "Target branch"},
                        "body": {"type": "string", "description": "Pull request description"},
                    },
                    "required": ["owner", "repo", "title", "head", "base"],
                },
                category="Pull Requests",
                default_base_url=base,
                path_params=["owner", "repo"],
            )
        )
        self.register_action(
            _HttpAction(
                action_id="forgejo.comment_issue",
                name="Comment on Issue or PR",
                description="Add a comment to a Forgejo issue or pull request.",
                method="POST",
                path_template="/repos/{owner}/{repo}/issues/{index}/comments",
                input_schema={
                    "type": "object",
                    "properties": {
                        "owner": {"type": "string", "description": "Repository owner"},
                        "repo": {"type": "string", "description": "Repository name"},
                        "index": {"type": "integer", "description": "Issue or PR number"},
                        "body": {"type": "string", "description": "Comment body"},
                    },
                    "required": ["owner", "repo", "index", "body"],
                },
                category="Issues",
                default_base_url=base,
                path_params=["owner", "repo", "index"],
            )
        )
