window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2317", {
  opcode: "OP_2317",
  parse(bytes) {
    if (bytes.length < 15) return null;
    const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
    let off = 0;
    const hitInfo = readU32(bytes, off); off += 4;
    const attacker = readPackedGuid(bytes, off); if (!attacker) return null; off = attacker.offset;
    const target = readPackedGuid(bytes, off); if (!target) return null; off = target.offset;
    const totalDamage = off + 4 <= bytes.length ? readU32(bytes, off) : 0;
    return {
      title: "SMSG_ATTACKER_STATE_UPDATE [2317 / 0x090D] (V5 / Build 16057)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Hit Info", `0x${hitInfo.toString(16).toUpperCase()} (${hitInfo})`],
        ["Attacker GUID", attacker.formatted],
        ["Target GUID", target.formatted],
        ["Total Damage", `${totalDamage}`]
      ]
    };
  }
});