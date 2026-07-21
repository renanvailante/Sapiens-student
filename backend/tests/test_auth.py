"""Sapiens App1 backend auth tests."""
import os
import time
import re
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://app1-firestore-sync.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"

TS = int(time.time())
EMAIL = f"aluno-test-{TS}@sapiens.dev"
PASSWORD = "Sapiens123!"
NAME = "Aluno Teste"

state = {}


# ---------- health ----------
def test_health():
    r = requests.get(f"{API}/")
    assert r.status_code == 200
    data = r.json()
    assert data.get("app") == "sapiens-app1"
    assert data.get("status") == "ok"


# ---------- register ----------
def test_register_success():
    r = requests.post(f"{API}/auth/register", json={"name": NAME, "email": EMAIL, "password": PASSWORD})
    assert r.status_code == 200, r.text
    data = r.json()
    assert "access_token" in data and isinstance(data["access_token"], str) and len(data["access_token"]) > 20
    assert data.get("token_type") == "bearer"
    u = data["user"]
    assert u["email"] == EMAIL.lower()
    assert u["name"] == NAME
    assert re.match(r"^STU-[A-F0-9]{8}$", u["student_id"]), f"Bad student_id: {u['student_id']}"
    assert "id" in u and "created_at" in u
    state["token"] = data["access_token"]
    state["user"] = u


def test_register_duplicate_email():
    r = requests.post(f"{API}/auth/register", json={"name": NAME, "email": EMAIL, "password": PASSWORD})
    assert r.status_code == 400
    assert "already" in r.json().get("detail", "").lower()


# ---------- login ----------
def test_login_success():
    r = requests.post(f"{API}/auth/login", json={"email": EMAIL, "password": PASSWORD})
    assert r.status_code == 200, r.text
    data = r.json()
    assert "access_token" in data
    assert data["user"]["email"] == EMAIL.lower()
    assert data["user"]["student_id"] == state["user"]["student_id"]


def test_login_wrong_password():
    r = requests.post(f"{API}/auth/login", json={"email": EMAIL, "password": "WrongPass123!"})
    assert r.status_code == 401


def test_login_case_insensitive_email():
    r = requests.post(f"{API}/auth/login", json={"email": EMAIL.upper(), "password": PASSWORD})
    assert r.status_code == 200


# ---------- me ----------
def test_me_with_token():
    token = state.get("token")
    assert token, "no token from register"
    r = requests.get(f"{API}/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert r.status_code == 200, r.text
    data = r.json()
    assert data["email"] == EMAIL.lower()
    assert data["student_id"] == state["user"]["student_id"]
    assert data["name"] == NAME


def test_me_without_token():
    r = requests.get(f"{API}/auth/me")
    assert r.status_code in (401, 403)


def test_me_invalid_token():
    r = requests.get(f"{API}/auth/me", headers={"Authorization": "Bearer garbage.token.value"})
    assert r.status_code == 401


# ---------- validation ----------
def test_register_bad_email():
    r = requests.post(f"{API}/auth/register", json={"name": "X", "email": "not-an-email", "password": PASSWORD})
    assert r.status_code == 422


def test_register_short_password():
    r = requests.post(f"{API}/auth/register", json={"name": "X", "email": f"short-{TS}@x.com", "password": "123"})
    assert r.status_code == 422
