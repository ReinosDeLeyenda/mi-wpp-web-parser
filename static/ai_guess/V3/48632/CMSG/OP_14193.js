window.WPP_AI_GUESS.register("V3", "48632", "CMSG", "OP_14193", {
  opcode: "OP_14193",
  parse(bytes) {
    if (bytes.length < 12) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    return {
      title: "CMSG_AURA_SYNC_ACK [14193 / 0x3771] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Sync Flags", `0x${readU32(bytes, 0).toString(16).toUpperCase()}`],
        ["Entries Count", `${readU32(bytes, 4)}`]
      ]
    };
  }
});