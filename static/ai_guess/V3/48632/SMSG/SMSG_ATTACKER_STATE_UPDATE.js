window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "SMSG_ATTACKER_STATE_UPDATE", {
  opcode: "SMSG_ATTACKER_STATE_UPDATE",
  parse(bytes) {
    if (bytes.length < 25) return null;
    const { readU32, readI32, readF32, readPackedGuid128 } = window.WPP_AI_GUESS.helpers;

    let off = 0;
    const hasLogData = bytes[off++];
    const payloadSize = readU32(bytes, off); off += 4;
    const hitInfo = readU32(bytes, off); off += 4;

    const attacker = readPackedGuid128(bytes, off); if (!attacker) return null; off = attacker.offset;
    const target = readPackedGuid128(bytes, off); if (!target) return null; off = target.offset;

    if (off + 13 > bytes.length) return null;
    const damage = readI32(bytes, off); off += 4;
    const originalDamage = readI32(bytes, off); off += 4;
    const overDamage = readI32(bytes, off); off += 4;
    const subDmgCount = bytes[off++];

    const subDmgs = new Array();
    for (let i = 0; i < subDmgCount && off + 12 <= bytes.length; i++) {
      const schoolMask = readU32(bytes, off); off += 4;
      const floatDmg = readF32(bytes, off).toFixed(1); off += 4;
      const intDmg = readI32(bytes, off); off += 4;
      subDmgs.push(`School 0x${schoolMask.toString(16).toUpperCase()}: ${intDmg} (${floatDmg})`);
    }

    let victimState = off < bytes.length ? bytes[off++] : 0;
    let attackerState = off + 4 <= bytes.length ? readI32(bytes, off) : 0;
    if (off + 4 <= bytes.length) off += 4;
    let meleeSpellId = off + 4 <= bytes.length ? readU32(bytes, off) : 0;
    if (off + 4 <= bytes.length) off += 4;

    const fields = [
      ["Hit Info", `0x${hitInfo.toString(16).toUpperCase()} (${hitInfo})`],
      ["Attacker GUID", attacker.formatted],
      ["Target GUID", target.formatted],
      ["Damage / Original / Over", `${damage} / ${originalDamage} (Overkill: ${overDamage})`],
      ["SubDamage", subDmgs.length ? subDmgs.join(" | ") : "None"],
      ["VictimState / AttackerState", `${victimState} / ${attackerState} (Spell: ${meleeSpellId})`]
    ];

    const rem = bytes.length - off;
    if (rem > 0) {
      const tailHex = Array.from(bytes.slice(off)).map(b => b.toString(16).toUpperCase().padStart(2, "0")).join(" ");
      fields.push([`Trailing / ContentTuning (${rem}B - Safe Read)`, tailHex]);
      off = bytes.length;
    }

    return {
      title: "SMSG_ATTACKER_STATE_UPDATE [0x2951] (V3 / Build 48632)",
      consumed: `${off} / ${bytes.length} bytes (Size header: ${payloadSize}, LogData: ${hasLogData})`,
      fields
    };
  }
});
