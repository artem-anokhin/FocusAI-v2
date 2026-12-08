ADMIN = {"x-admin-token": "test-admin"}


def test_stats_aggregate_feedback(client):
    for body in [{"rating": "up"}, {"rating": "down", "reason": "Банально", "card_id": "habits"}]:
        assert client.post("/feedback", json=body).status_code == 204
    s = client.get("/admin/stats", headers=ADMIN).json()
    assert s["feedback_total"] == 2 and s["helpful_share"] == 0.5
    assert s["miss_reasons"] == [{"name": "Банально", "count": 1}]
    assert s["missed_cards"] == [{"name": "habits", "count": 1}]
    assert sum(d["count"] for d in s["feedback_by_day"]) == 2


def test_feedback_takes_no_free_text(client):
    assert client.post("/feedback", json={"rating": "down", "reason": "мой секрет"}).status_code == 422
    assert client.post("/feedback", json={"rating": "meh"}).status_code == 422


def test_admin_is_closed_without_the_token(client):
    assert client.get("/admin/stats").status_code == 403
    assert client.get("/admin/stats", headers={"x-admin-token": "nope"}).status_code == 403
    assert "статистика" in client.get("/admin").text


def test_health_cors_and_headers(client):
    r = client.get("/health", headers={"origin": "https://focusai-v2.vercel.app"})
    assert r.json() == {"ok": True}
    assert r.headers["access-control-allow-origin"] == "https://focusai-v2.vercel.app"
    assert r.headers["x-content-type-options"] == "nosniff"
    assert (
        "access-control-allow-origin"
        not in client.get("/health", headers={"origin": "https://evil.example"}).headers
    )
