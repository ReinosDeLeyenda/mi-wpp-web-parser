window.WPP_AI_GUESS.register("V3", "49345", "CMSG", "OP_14193", {
  opcode: "OP_14193",
  parse(bytes) {
    if (bytes.length < 16) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    return {
      title: "CMSG_AURA_UPDATE_SYNC [14193 / 0x3771] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["SyncType", `${readU32(bytes, 0)}`],
        ["EntryCount", `${readU32(bytes, 4)}`],
        ["First SpellID", `${readU32(bytes, 8)}`]
      ]
    };
  }
});