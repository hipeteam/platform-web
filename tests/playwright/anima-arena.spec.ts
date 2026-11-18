import { expect, test } from "@playwright/test";

const CANONICAL_SPECIES = new Set([
  "ember_wolf",
  "moss_golem",
  "storm_hawk",
  "frost_serpent",
  "bloom_guardian",
  "shadow_abyss_tiger",
  "flame_drake",
  "coral_leviathan",
  "crystal_rhino",
  "thunder_panther",
  "lunar_stag",
  "iron_beetle",
  "venom_spider",
  "abyss_shark",
  "phoenix_wisp",
]);

test.describe("Anima Arena Slither & Realtime PvP", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem("devnexus_clean_slate_epoch", "production_clean_slate_2026_11_08_v2_4v4");
      window.localStorage.setItem("anima_beasts_starter_claimed_v1", "1");
      window.localStorage.setItem("anima_beasts_starter_welcome_v1", "1");
      window.localStorage.setItem("anima_beasts_starter_claimed_v1::guest", "1");
      window.localStorage.setItem("anima_beasts_starter_welcome_v1::guest", "1");
      window.localStorage.setItem("anima_beasts_full_deploy_reset_v6_migrated::guest", "true");
      window.sessionStorage.setItem("anima_checkin_prompted_today", "true");
    });
  });

  test("opens Slither from the Anima Arena page", async ({ page }) => {
    await page.goto("/anima-arena");
    await page.getByTestId("slither-button").click();

    await expect(page).toHaveURL(/\/anima-arena\/slither$/);
    await expect(page.getByRole("button", { name: "Vào trận" })).toBeVisible();
    await expect(page.locator("canvas").first()).toBeVisible();
  });

  test("renders the Slither lobby, requests signed /api/slither/ticket with skin_id, and falls back to offline AI", async ({
    page,
  }) => {
    const ticketBodies: Array<{ room_id?: string; skin_id?: string; player_id?: string }> = [];
    const connectedWsUrls: string[] = [];

    await page.route("**/api/slither/online*", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ onlineCount: 7, rooms: [] }),
      });
    });

    await page.route("**/api/slither/ticket", async (route) => {
      const payload = route.request().postDataJSON() as {
        room_id?: string;
        skin_id?: string;
        player_id?: string;
      };
      ticketBodies.push(payload);
      const skin = payload.skin_id || "gold";
      const room = payload.room_id || "slither_public_arena";
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          ticket: `tkt_${skin}`,
          room_id: room,
          player_id: payload.player_id || "guest_slither_pw",
          skin_id: skin,
          ws_url: `/api/slither/ws/${room}`,
        }),
      });
    });

    await page.routeWebSocket(/\/api\/slither\/ws\/.*(?:\?|&)ticket=tkt_/, (ws) => {
      connectedWsUrls.push(ws.url());
      ws.onMessage(() => {
        // acknowledge frames without terminating session
      });
    });

    await page.goto("/anima-arena/slither");
    await expect(page.getByRole("button", { name: "Vào trận" })).toBeVisible();
    await expect.poll(() => ticketBodies.length).toBeGreaterThanOrEqual(1);
    expect(ticketBodies[0]?.skin_id).toBe("gold");
    await expect.poll(() => connectedWsUrls.some((u) => u.includes("ticket=tkt_gold"))).toBe(true);

    // Changing skin must issue a fresh signed ticket binding the new skin_id
    await page.getByText(/Nham Thạch Núi Lửa/i).click();
    await expect.poll(() => ticketBodies.some((b) => b.skin_id === "magma")).toBe(true);
    await expect.poll(() => connectedWsUrls.some((u) => u.includes("ticket=tkt_magma"))).toBe(true);

    await page.getByRole("button", { name: "Vào trận" }).click();
    await expect(page.locator("canvas").first()).toBeVisible();
  });

  test("Slither cleanly falls back to offline AI practice when ticket endpoint fails", async ({
    page,
  }) => {
    await page.route("**/api/slither/online*", async (route) => {
      await route.fulfill({ status: 503, contentType: "application/json", body: "{}" });
    });
    await page.route("**/api/slither/ticket", async (route) => {
      await route.fulfill({ status: 503, contentType: "application/json", body: "{}" });
    });

    await page.goto("/anima-arena/slither");
    const playButton = page.getByRole("button", { name: "Vào trận" });
    await expect(playButton).toBeVisible();
    await playButton.click();
    await expect(page.locator("canvas").first()).toBeVisible();
  });

  test("plays 4v4 server-authoritative Anima Arena PvP flow (leaderboard, ticket, stage_id, targetIndex, MATCH_RESUMED & Elo)", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem("anima_arena_guest_id_v1", "guest_pw_pvp");
    });

    let lastJoinedMsg: Record<string, unknown> | null = null;
    let lastActionMsg: Record<string, unknown> | null = null;
    let activeWs: import("@playwright/test").WebSocketRoute | null = null;
    let callerSessionId = "sess_pw";

    await page.route("**/api/anima-arena/pvp/leaderboard*", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          total_players: 2,
          entries: [
            {
              rank: 1,
              guest_id: "top_champion",
              display_name: "Lôi Long Vương",
              avatar_species_id: "storm_hawk",
              rating: 1420,
              wins: 14,
              losses: 3,
              streak: 5,
              updated_at: "2026-11-18T00:00:00Z",
            },
            {
              rank: 2,
              guest_id: "guest_pw_pvp",
              display_name: "Nhà Huấn Luyện PW",
              avatar_species_id: "ember_wolf",
              rating: 1050,
              wins: 2,
              losses: 1,
              streak: 1,
              updated_at: "2026-11-18T00:00:00Z",
            },
          ],
        }),
      });
    });

    await page.route("**/api/anima-arena/pvp/profile*", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          guest_id: "guest_pw_pvp",
          rating: 1050,
          wins: 2,
          losses: 1,
          streak: 1,
        }),
      });
    });

    await page.route("**/api/anima-arena/pvp/ticket", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          ticket: "anima_tkt_4v4",
          ws_url: "/api/anima-arena/ws/pvp/lobby?ticket=anima_tkt_4v4",
          guest_id: "guest_pw_pvp",
          room_id: "lobby",
          expires_at: 9999999999,
        }),
      });
    });

    const authoritativeMyTeam = [
      {
        petId: "my_srv_0",
        speciesId: "ember_wolf",
        name: "Sói Hỏa Server",
        element: "fire",
        role: "attacker",
        level: 10,
        maxHp: 880,
        currentHp: 880,
        atk: 120,
        def: 60,
        spd: 92,
        skills: [
          { id: "flame_fang", name: "Nanh Lửa", type: "basic", power: 45, cd: 0 },
          { id: "inferno_burst", name: "Bùng Nổ Hỏa", type: "skill", power: 95, cd: 2 },
        ],
      },
      {
        petId: "my_srv_1",
        speciesId: "moss_golem",
        name: "Người Đá Rêu",
        element: "earth",
        role: "tank",
        level: 10,
        maxHp: 1120,
        currentHp: 1120,
        atk: 75,
        def: 95,
        spd: 55,
      },
      {
        petId: "my_srv_2",
        speciesId: "storm_hawk",
        name: "Ưng Bão",
        element: "lightning",
        role: "assassin",
        level: 10,
        maxHp: 760,
        currentHp: 760,
        atk: 130,
        def: 50,
        spd: 112,
      },
      {
        petId: "my_srv_3",
        speciesId: "bloom_guardian",
        name: "Tinh Linh Hoa",
        element: "nature",
        role: "support",
        level: 10,
        maxHp: 940,
        currentHp: 940,
        atk: 70,
        def: 68,
        spd: 80,
      },
    ];

    const authoritativeOppTeam = [
      {
        petId: "opp_0",
        speciesId: "frost_serpent",
        name: "Băng Xà 1",
        element: "ice",
        maxHp: 700,
        currentHp: 700,
        atk: 95,
        def: 65,
        spd: 82,
      },
      {
        petId: "opp_1",
        speciesId: "coral_leviathan",
        name: "Giao Long 2",
        element: "water",
        maxHp: 900,
        currentHp: 900,
        atk: 85,
        def: 85,
        spd: 70,
      },
      {
        petId: "opp_2",
        speciesId: "abyss_shark",
        name: "Cá Mập 3",
        element: "water",
        maxHp: 720,
        currentHp: 720,
        atk: 115,
        def: 52,
        spd: 98,
      },
      {
        petId: "opp_3",
        speciesId: "shadow_abyss_tiger",
        name: "Hắc Hổ 4",
        element: "dark",
        maxHp: 780,
        currentHp: 780,
        atk: 118,
        def: 58,
        spd: 96,
      },
    ];

    await page.routeWebSocket(/\/api\/anima-arena\/ws\/pvp\/lobby\?ticket=anima_tkt_4v4/, (ws) => {
      activeWs = ws;
      ws.onMessage((raw) => {
        const msg = JSON.parse(String(raw)) as Record<string, unknown>;
        if (typeof msg.sessionId === "string" && msg.sessionId) {
          callerSessionId = msg.sessionId;
        }
        if (msg.type === "QUEUE_JOIN") {
          lastJoinedMsg = msg;
          ws.send(JSON.stringify({ type: "QUEUE_JOINED", data: { rating: 1050, wins: 2, losses: 1 } }));
          ws.send(
            JSON.stringify({
              type: "MATCH_FOUND",
              data: {
                roomId: "room_4v4_pw",
                ticket: "anima_tkt_4v4",
                stageId: String(msg.stageId || "volcano"),
                turn: 1,
                opponent: {
                  playerId: "opp_session_99",
                  guestId: "opp_guest_99",
                  rating: 1180,
                  nickname: "Kỳ Phùng Địch Thủ",
                  pet: authoritativeOppTeam[0],
                  team: authoritativeOppTeam,
                },
                yourPet: authoritativeMyTeam[0],
                yourTeam: authoritativeMyTeam,
              },
            }),
          );
        }
        if (msg.type === "ACTION_SUBMIT") {
          lastActionMsg = msg;
          ws.send(JSON.stringify({ type: "ACTION_ACCEPTED", data: { turnId: msg.turnId } }));
        }
      });
    });

    await page.goto("/anima-arena/pvp");

    // 1. Real Elo leaderboard renders
    const leaderboard = page.getByTestId("pvp-elo-leaderboard");
    await expect(leaderboard).toBeVisible();
    await expect(leaderboard).toContainText("Lôi Long Vương");
    await expect(leaderboard).toContainText("1420 Elo");

    // 2. Select volcano stage and join ranked queue
    await page.getByTestId("pvp-stage-volcano").click();
    await page.getByTestId("pvp-join-queue-btn").click();

    await expect.poll(() => lastJoinedMsg !== null).toBe(true);
    expect(lastJoinedMsg?.stage_id).toBe("volcano");
    const sentSquad = lastJoinedMsg?.squad as Array<{ speciesId: string }>;
    expect(sentSquad.length).toBeGreaterThanOrEqual(1);
    expect(sentSquad.length).toBeLessThanOrEqual(4);
    for (const unit of sentSquad) {
      expect(CANONICAL_SPECIES.has(unit.speciesId)).toBe(true);
    }

    // 3. Authoritative 4v4 duel state rendered from server MATCH_FOUND
    await expect(page.getByTestId("pvp-duel-prompt")).toContainText("4v4");
    await expect(page.getByTestId("pvp-duel-prompt")).toContainText("Hỏa Sơn");
    await expect(page.getByText("880/880 HP")).toBeVisible();
    await expect(page.getByTestId("pvp-opp-unit-2")).toBeVisible();

    // 4. Target enemy index 2 ("Cá Mập 3") and submit inferno_burst skill
    await page.getByTestId("pvp-opp-unit-2").click();
    await page.getByTestId("pvp-skill-inferno_burst").click();

    await expect.poll(() => lastActionMsg !== null).toBe(true);
    expect(lastActionMsg?.skillId).toBe("inferno_burst");
    expect(lastActionMsg?.targetIndex).toBe(2);
    expect(lastActionMsg?.targetId).toBe("opp_2");
    expect(lastActionMsg?.targetGuestId).toBe("opp_guest_99");

    // 5. Server sends authoritative PVP_TURN_RESOLVED updating HP & advancing turn
    activeWs!.send(
      JSON.stringify({
        type: "PVP_TURN_RESOLVED",
        data: {
          roomId: "room_4v4_pw",
          stageId: "volcano",
          turn: 1,
          isFinished: false,
          teams: {
            a: authoritativeMyTeam.map((p, idx) =>
              idx === 0 ? { ...p, currentHp: 720 } : p,
            ),
            b: authoritativeOppTeam.map((p, idx) =>
              idx === 2 ? { ...p, currentHp: 180 } : p,
            ),
          },
          events: [
            {
              actorId: callerSessionId,
              actorPetId: "my_srv_0",
              skillId: "inferno_burst",
              targetPetId: "opp_2",
              damageDealt: 540,
              isCrit: true,
              targetHpRemaining: 180,
            },
            {
              actorId: "opp_session_99",
              actorPetId: "opp_0",
              skillId: "ice_shard",
              targetPetId: "my_srv_0",
              damageDealt: 160,
              isCrit: false,
              targetHpRemaining: 720,
            },
          ],
        },
      }),
    );

    await expect(page.getByTestId("pvp-duel-prompt")).toContainText("Hiệp 2");
    await expect(page.getByText("720/880 HP")).toBeVisible();

    // 6. Server sends MATCH_RESUMED reconnect snapshot at turn 3
    activeWs!.send(
      JSON.stringify({
        type: "MATCH_RESUMED",
        data: {
          roomId: "room_4v4_pw",
          turn: 3,
          stageId: "volcano",
          yourTeam: authoritativeMyTeam.map((p, idx) =>
            idx === 0 ? { ...p, currentHp: 650 } : p,
          ),
          opponentTeam: authoritativeOppTeam.map((p, idx) =>
            idx === 2 ? { ...p, currentHp: 0 } : p,
          ),
        },
      }),
    );

    await expect(page.getByTestId("pvp-duel-prompt")).toContainText("Hiệp 3");
    await expect(page.getByText("650/880 HP")).toBeVisible();

    // 7. Match finished + Elo settlement dialog
    activeWs!.send(
      JSON.stringify({
        type: "PVP_MATCH_FINISHED",
        data: {
          roomId: "room_4v4_pw",
          winnerId: callerSessionId,
          status: "COMPLETED",
          ratingChanges: [
            {
              playerId: callerSessionId,
              guestId: "guest_pw_pvp",
              oldRating: 1050,
              newRating: 1082,
              delta: 32,
              wins: 3,
              losses: 1,
              streak: 2,
            },
          ],
          rewards: [{ playerId: callerSessionId, gold: 200, exp: 120 }],
        },
      }),
    );

    await expect(page.getByRole("dialog")).toContainText("Thắng");
    await expect(page.getByRole("dialog")).toContainText("1082");
    await expect(page.getByRole("dialog")).toContainText("(+32 Elo)");
  });

  test("fits mobile-320 viewport without page-level horizontal overflow on PvP and Slither", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.route("**/api/anima-arena/pvp/leaderboard*", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          total_players: 1,
          entries: [
            {
              rank: 1,
              guest_id: "champ_320",
              display_name: "Đấu Sĩ 320px",
              avatar_species_id: "ember_wolf",
              rating: 1200,
              wins: 5,
              losses: 1,
              streak: 2,
              updated_at: "2026-11-18T00:00:00Z",
            },
          ],
        }),
      });
    });

    await page.goto("/anima-arena/pvp");
    await expect(page.getByTestId("pvp-elo-leaderboard")).toBeVisible();
    const pvpOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(pvpOverflow).toBe(false);

    await page.goto("/anima-arena/slither");
    await expect(page.getByRole("button", { name: "Vào trận" })).toBeVisible();
    const slitherOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(slitherOverflow).toBe(false);
  });
});
