window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2729", {
  opcode: "OP_2729",
  parse(bytes) {
    if (bytes.length < 4) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    const counter = readU32(bytes, 0);
    const ticks = bytes.length >= 8 ? readU32(bytes, 4) : 0;
    return {
      title: "SMSG_TIME_SYNC_REQUEST [2729 / 0x0AA9] (V5 / Build 16057)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Sync Counter", `${counter}`],
        ["Server Ticks / Footer", `${ticks}`]
      ]
    };
  }
});