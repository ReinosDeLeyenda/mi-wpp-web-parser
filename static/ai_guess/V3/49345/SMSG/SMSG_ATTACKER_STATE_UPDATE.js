window.WPP_AI_GUESS.register("V3", "49345", "SMSG", "SMSG_ATTACKER_STATE_UPDATE", {
  opcode: "SMSG_ATTACKER_STATE_UPDATE",
  parse(bytes) {
    if (bytes.length < 45) return null;
    const { readU32, readI32, readF32, readSmartGuid } = window.WPP_AI_GUESS.helpers;
    let off = 0;
    const hitInfo = readU32(bytes, off); off += 4;
    const attacker = readSmartGuid(bytes, off);
    if (!attacker) return null;
    off = attacker.offset;
    const target = readSmartGuid(bytes, off);
    if (!target) return null;
    off = target.offset;
    const damage = readI32(bytes, off); off += 4;
    const origDamage = readI32(bytes, off); off += 4;
    const overDamage = readI32(bytes, off); off += 4;
    const subDmgCount = bytes[off++];
    const fields = [
      ["HitInfo", `0x${hitInfo.toString(16).toUpperCase()} (${hitInfo})`],
      ["AttackerGUID", attacker.formatted],
      ["TargetGUID", target.formatted],
      ["Damage / Original / Over", `${damage} / ${origDamage} / ${overDamage}`]
    ];
    for (let i = 0; i < subDmgCount && off + 12 <= bytes.length; i++) {
      const school = readU32(bytes, off); off += 4;
      const fDmg = readF32(bytes, off); off += 4;
      const iDmg = readI32(bytes, off); off += 4;
      fields.push([`SubDmg [${i}]`, `School ${school} | ${iDmg} (${fDmg.toFixed(1)})`]);
    }
    if (off + 9 <= bytes.length) {
      const victimState = bytes[off++];
      const attackerState = readI32(bytes, off); off += 4;
      const meleeSpellId = readU32(bytes, off); off += 4;
      fields.push(["Victim / Attacker State", `${victimState} / ${attackerState}`]);
      fields.push(["MeleeSpellID", `${meleeSpellId}`]);
    }
    if ((hitInfo & 0x00800000) && off + 4 <= bytes.length) {
      fields.push(["RageGained", `${readI32(bytes, off)}`]); off += 4;
    }
    if ((hitInfo & 0x00001000) && off + 4 <= bytes.length) {
      fields.push(["BlockRoll", `${readI32(bytes, off)}`]); off += 4;
    }
    return {
      title: "SMSG_ATTACKER_STATE_UPDATE [0x2951] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields
    };
  }
});