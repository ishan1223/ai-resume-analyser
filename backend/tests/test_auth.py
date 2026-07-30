def test_signup_success(client):
    response = client.post(
        "/api/auth/signup",
        json={
            "email": "testuser@example.com",
            "full_name": "Test User",
            "password": "Password123!",
        },
    )
    assert response.status_code == 201
    data = response.json()
    assert "access_token" in data
    assert "refresh_token" in data
    assert data["user"]["email"] == "testuser@example.com"


def test_signup_duplicate_email(client):
    user_payload = {
        "email": "duplicate@example.com",
        "full_name": "Duplicate User",
        "password": "Password123!",
    }
    first_resp = client.post("/api/auth/signup", json=user_payload)
    assert first_resp.status_code == 201

    second_resp = client.post("/api/auth/signup", json=user_payload)
    assert second_resp.status_code == 400
    assert second_resp.json()["detail"] == "Email already registered"


def test_login_success(client):
    client.post(
        "/api/auth/signup",
        json={
            "email": "login@example.com",
            "full_name": "Login User",
            "password": "Password123!",
        },
    )
    response = client.post(
        "/api/auth/login",
        json={"email": "login@example.com", "password": "Password123!"},
    )
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert "refresh_token" in data


def test_login_invalid_password(client):
    client.post(
        "/api/auth/signup",
        json={
            "email": "wrongpass@example.com",
            "full_name": "User",
            "password": "Password123!",
        },
    )
    response = client.post(
        "/api/auth/login",
        json={"email": "wrongpass@example.com", "password": "WrongPassword!"},
    )
    assert response.status_code == 401


def test_refresh_token_success(client):
    signup_resp = client.post(
        "/api/auth/signup",
        json={
            "email": "refresh@example.com",
            "full_name": "Refresh User",
            "password": "Password123!",
        },
    )
    refresh_token = signup_resp.json()["refresh_token"]

    response = client.post("/api/auth/refresh", json={"refresh_token": refresh_token})
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert "refresh_token" in data


def test_get_me(client):
    signup_resp = client.post(
        "/api/auth/signup",
        json={
            "email": "me@example.com",
            "full_name": "Me User",
            "password": "Password123!",
        },
    )
    access_token = signup_resp.json()["access_token"]

    response = client.get(
        "/api/auth/me", headers={"Authorization": f"Bearer {access_token}"}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["email"] == "me@example.com"
