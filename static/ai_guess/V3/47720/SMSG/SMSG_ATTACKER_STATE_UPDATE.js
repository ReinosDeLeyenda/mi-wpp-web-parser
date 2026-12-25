window.WPP_AI_GUESS.register("V3", "47720", "SMSG", "SMSG_ATTACKER_STATE_UPDATE", {
  opcode: "SMSG_ATTACKER_STATE_UPDATE",
  parse(bytes) {
    if (bytes.length < 30) return null;
    const { readU32, readI32, readPackedGuid128 } = window.WPP_AI_GUESS.helpers;
    let off = 1;
    const size = readU32(bytes, off); off += 4;
    const hitInfo = readU32(bytes, off); off += 4;
    const attacker = readPackedGuid128(bytes, off); if (!attacker) return null; off = attacker.offset;
    const target = readPackedGuid128(bytes, off); if (!target) return null; off = target.offset;
    if (off + 13 > bytes.length) return null;
    const damage = readU32(bytes, off); off += 4;
    const origDamage = readU32(bytes, off); off += 4;
    const overDamage = readI32(bytes, off); off += 4;
    const subDmgCount = bytes[off++];
    let schoolMask = 0;
    if (subDmgCount > 0 && off + 12 <= bytes.length) {
      schoolMask = readU32(bytes, off);
      off += 12 * subDmgCount;
    }
    const victimState = off < bytes.length ? bytes[off++] : 0;
    const attackerState = off + 4 <= bytes.length ? readI32(bytes, off) : 0;
    return {
      title: "SMSG_ATTACKER_STATE_UPDATE [0x2951] (V3 / Build 47720 - Fix ContentTuning 3.4.1)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Hit Info", `0x${hitInfo.toString(16).toUpperCase()} (${hitInfo})`],
        ["Attacker GUID", attacker.formatted],
        ["Target GUID", target.formatted],
        ["Damage / Original / Overkill", `${damage} / ${origDamage} (Overkill: ${overDamage})`],
        ["School Mask / VictimState", `School: ${schoolMask} | VictimState: ${victimState} | AttackerState: ${attackerState}`]
      ]
    };
  }
});