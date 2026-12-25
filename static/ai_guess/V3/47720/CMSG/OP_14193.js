window.WPP_AI_GUESS.register("V3", "47720", "CMSG", "OP_14193", {
  opcode: "OP_14193",
  parse(bytes) {
    if (bytes.length < 16) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    return {
      title: "CMSG_CANCEL_AURA [14193 / 0x3771] (V3 / Build 47720)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Sequence / Entry Count", `Seq: ${readU32(bytes, 0)} | Entries: ${readU32(bytes, 4)}`], ["First Spell ID", `${readU32(bytes, 8)}`]]
    };
  }
});