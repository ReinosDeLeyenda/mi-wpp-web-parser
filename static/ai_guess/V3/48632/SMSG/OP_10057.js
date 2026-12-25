window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_10057", {
  opcode: "OP_10057",
  guessedName: "SMSG_INIT_WORLD_STATES",
  parse(bytes) {
    if (bytes.length < 16) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    const pairs = Math.floor((bytes.length - 16) / 8);
    return {
      title: "SMSG_INIT_WORLD_STATES [10057 / 0x2749] (V3 Classic / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Map / Zone / Area", `${readU32(bytes, 0)} / ${readU32(bytes, 4)} / ${readU32(bytes, 8)}`],
        ["World State Pairs", `${pairs} entries`]
      ]
    };
  }
});