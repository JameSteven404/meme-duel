// SPDX-License-Identifier: AGPL-3.0-only
#include <cstdint>
#include <memory>
#include <string>
#include <unordered_map>

#include <emscripten/emscripten.h>
#include "ocgapi.h"
#include "ocgapi_constants.h"

namespace {
struct CardEntry {
    OCG_CardData data{};
    uint16_t setcodes[2]{};
};

struct Session {
    OCG_Duel duel = nullptr;
    std::unordered_map<uint32_t, CardEntry> cards;
    std::unordered_map<std::string, std::string> scripts;
    std::string error;

    ~Session() { OCG_DestroyDuel(duel); }
};

void card_reader(void* payload, uint32_t code, OCG_CardData* output) {
    auto& session = *static_cast<Session*>(payload);
    const auto entry = session.cards.find(code);
    *output = {};
    if (entry != session.cards.end()) {
        *output = entry->second.data;
        output->setcodes = entry->second.setcodes;
    } else if (code != 0 && session.error.empty()) {
        session.error = "Missing card data for code " + std::to_string(code);
    }
}

int script_reader(void* payload, OCG_Duel duel, const char* name) {
    const auto& scripts = static_cast<Session*>(payload)->scripts;
    const auto script = scripts.find(name);
    if (script == scripts.end()) return 0;
    return OCG_LoadScript(duel, script->second.data(), script->second.size(), name);
}

void log_handler(void* payload, const char* message, int type) {
    auto& error = static_cast<Session*>(payload)->error;
    if (type == OCG_LOG_TYPE_ERROR && error.empty()) error = message;
}
}

// Flat arguments keep the JS side independent of the core's C++ layout and pointers.
extern "C" {
EMSCRIPTEN_KEEPALIVE uint32_t md_version() {
    int major, minor;
    OCG_GetVersion(&major, &minor);
    return (static_cast<uint32_t>(major) << 16) | static_cast<uint32_t>(minor);
}

EMSCRIPTEN_KEEPALIVE Session* md_create(uint32_t seed, uint32_t lp0, uint32_t lp1, uint32_t opening) {
    auto session = std::make_unique<Session>();
    OCG_DuelOptions options{};
    options.seed[0] = seed;
    options.seed[1] = 0x243f6a8885a308d3ULL;
    options.seed[2] = 0x13198a2e03707344ULL;
    options.seed[3] = 0xa4093822299f31d0ULL;
    options.flags = DUEL_MODE_MR5 | DUEL_PSEUDO_SHUFFLE;
    options.team1 = {lp0, opening, 1};
    options.team2 = {lp1, opening, 1};
    options.cardReader = card_reader;
    options.payload1 = session.get();
    options.scriptReader = script_reader;
    options.payload2 = session.get();
    options.logHandler = log_handler;
    options.payload3 = session.get();
    if (OCG_CreateDuel(&session->duel, &options) != OCG_DUEL_CREATION_SUCCESS) return nullptr;
    return session.release();
}

EMSCRIPTEN_KEEPALIVE void md_destroy(Session* session) { delete session; }

EMSCRIPTEN_KEEPALIVE void md_register_card(Session* session, uint32_t code, uint32_t type, uint32_t level,
                                         int32_t atk, int32_t def, uint32_t markers, uint16_t setcode) {
    auto& entry = session->cards[code];
    auto& data = entry.data;
    data.code = code;
    data.type = type;
    if (type & TYPE_MONSTER) {
        data.level = level;
        data.attack = atk;
        data.defense = def;
        data.link_marker = markers;
        data.attribute = ATTRIBUTE_EARTH;
        data.race = RACE_WARRIOR;
    }
    entry.setcodes[0] = setcode;
}

EMSCRIPTEN_KEEPALIVE int md_script(Session* session, const char* name, const char* source, uint32_t size, int preload) {
    if (preload) return OCG_LoadScript(session->duel, source, size, name);
    session->scripts.emplace(name, std::string(source, size));
    return 1;
}

EMSCRIPTEN_KEEPALIVE void md_add_card(Session* session, uint32_t code, uint8_t player, uint32_t location,
                                    uint32_t sequence, uint32_t position) {
    const OCG_NewCardInfo info{player, 0, code, player, location, sequence, position};
    OCG_DuelNewCard(session->duel, &info);
}

EMSCRIPTEN_KEEPALIVE void md_start(Session* session) { OCG_StartDuel(session->duel); }
EMSCRIPTEN_KEEPALIVE int md_process(Session* session) { return OCG_DuelProcess(session->duel); }
EMSCRIPTEN_KEEPALIVE const void* md_message(Session* session, uint32_t* size) {
    return OCG_DuelGetMessage(session->duel, size);
}
EMSCRIPTEN_KEEPALIVE void md_respond(Session* session, const void* response, uint32_t size) {
    OCG_DuelSetResponse(session->duel, response, size);
}
EMSCRIPTEN_KEEPALIVE const void* md_field(Session* session, uint32_t* size) {
    return OCG_DuelQueryField(session->duel, size);
}
EMSCRIPTEN_KEEPALIVE const void* md_card(Session* session, uint8_t player, uint32_t location,
                                       uint32_t sequence, uint32_t* size) {
    const OCG_QueryInfo query{QUERY_CODE | QUERY_POSITION | QUERY_ATTACK | QUERY_OVERLAY_CARD,
                              player, location, sequence, 0};
    *size = 0;
    return OCG_DuelQuery(session->duel, size, &query);
}
EMSCRIPTEN_KEEPALIVE const char* md_error(Session* session) { return session->error.c_str(); }
}
