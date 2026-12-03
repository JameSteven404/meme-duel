-- Helpers written for these fixtures. Constants follow the pinned ocgcore headers.
Rule = {
    single = 0x0001, field = 0x0002, activate = 0x0010, ignition = 0x0040, triggerForced = 0x0200,
    cardTarget = 0x0010, cannotDisable = 0x0400, singleRange = 0x20000, uncopyable = 0x40000,
    updateAttack = 100, summonProcedure = 34,
    freeChain = 1002, normalSummon = 1100, flipSummon = 1101, specialSummon = 1102, attack = 1130,
    deck = 0x01, monster = 0x01, monsterZone = 0x04, onField = 0x0c, extraDeck = 0x40,
    effect = 0x40, cost = 0x80, material = 0x8, linkMaterial = 0x10000000,
    xyz = 0x49000000, link = 0x4c000000, aiHoi = 0x1a01,
}

local function pair(first, second)
    local group = Group.CreateGroup()
    group:AddCard(first)
    group:AddCard(second)
    return group
end

local function fits(second, first, summoned, player)
    return second ~= first and Duel.GetLocationCountFromEx(player, player, pair(first, second), summoned) > 0
end

local function hasPartner(first, pool, summoned, player)
    return pool:IsExists(fits, 1, first, first, summoned, player)
end

-- Only the ordinary, exactly-two-material procedure used by these two cards.
function Rule.addTwoMaterialProcedure(card, method, eligible, send)
    card:EnableReviveLimit()
    local procedure = Effect.CreateEffect(card)
    procedure:SetType(Rule.field)
    procedure:SetCode(Rule.summonProcedure)
    procedure:SetProperty(Rule.uncopyable | Rule.cannotDisable)
    procedure:SetRange(Rule.extraDeck)
    procedure:SetValue(method)
    local function candidates(summoned, player)
        return Duel.GetMatchingGroup(eligible, player, Rule.monsterZone, 0, nil, summoned, player)
    end
    procedure:SetCondition(function(_, summoned, mustUse, onlyUse)
        if summoned == nil then return true end
        if mustUse or onlyUse then return false end
        local player = summoned:GetControler()
        local pool = candidates(summoned, player)
        return pool:IsExists(hasPartner, 1, nil, pool, summoned, player)
    end)
    procedure:SetTarget(function(effect, player, _, _, _, _, _, _, _, summoned)
        local pool = candidates(summoned, player)
        local first = pool:Filter(hasPartner, nil, pool, summoned, player):Select(player, 1, 1, nil):GetFirst()
        if not first then return false end
        local materials = pool:Filter(fits, first, first, summoned, player):Select(player, 1, 1, nil)
        if #materials ~= 1 then return false end
        materials:AddCard(first)
        materials:KeepAlive()
        effect:SetLabelObject(materials)
        return true
    end)
    procedure:SetOperation(function(effect, _, _, _, _, _, _, _, summoned)
        local materials = effect:GetLabelObject()
        summoned:SetMaterial(materials)
        send(summoned, materials)
        materials:DeleteGroup()
    end)
    card:RegisterEffect(procedure)
end
