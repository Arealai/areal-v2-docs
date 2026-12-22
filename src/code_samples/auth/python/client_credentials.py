import time

import requests

TOKEN_URL = "https://prod.auth0.areal.ai/oauth/token"
API_URL = "https://prod-api.v2.areal.ai"

_token = None
_expires_at = 0.0


def access_token() -> str:
    """Reuse one token until a minute before it expires."""
    global _token, _expires_at
    if _token is None or time.time() > _expires_at - 60:
        response = requests.post(
            TOKEN_URL,
            json={
                "grant_type": "client_credentials",
                "client_id": "<client_id>",
                "client_secret": "<client_secret>",
                "audience": f"{API_URL}/",
            },
            timeout=30,
        )
        response.raise_for_status()
        body = response.json()
        _token = body["access_token"]
        _expires_at = time.time() + body["expires_in"]
    return _token


response = requests.get(
    f"{API_URL}/api/v2/sessions/",
    headers={"Authorization": f"Bearer {access_token()}"},
    timeout=30,
)
response.raise_for_status()
print(response.json())
