window.WPP_AI_GUESS.register("V5", "16357", "SMSG", "SMSG_PLAY_SPELL_VISUAL_KIT", {
  opcode: "SMSG_PLAY_SPELL_VISUAL_KIT",
  parse(bytes) {
    if (bytes.length !== 19) return null;
    const { readU32, formatWowGuid } = window.WPP_AI_GUESS.helpers;
    let off = 0;
    const mask = bytes[off++];
    const gMask = Array.from({ length: 8 }, (_, i) => (mask >> i) & 1);
    const gBytes = new Uint8Array(8);
    const readXor = (idx) => { if (gMask[idx]) gBytes[idx] = bytes[off++] ^ 1; };
    const kitType = readU32(bytes, off); off += 4;
    readXor(0); readXor(2);
    const spellVisualKitId = readU32(bytes, off); off += 4;
    readXor(6);
    const duration = readU32(bytes, off); off += 4;
    readXor(3); readXor(4); readXor(5); readXor(1); readXor(7);
    if (off !== bytes.length) return null;
    return {
      title: "SMSG_PLAY_SPELL_VISUAL_KIT (V5 / Build 16357)",
      consumed: `${off} / ${bytes.length} bytes`,
      fields: [
        ["Guid", formatWowGuid(gBytes)],
        ["SpellVisualKitId", `${spellVisualKitId}`],
        ["KitType", `${kitType}`],
        ["Duration", `${duration}`]
      ]
    };
  }
});
