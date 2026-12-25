window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_9503", {
  opcode: "OP_9503",
  parse(bytes) {
    if (bytes.length < 4) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    return {
      title: "SMSG_INSTANCE_RESET [9503 / 0x251F] (V4 / Build 15211)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Value / Delay (Uint32)", `${readU32(bytes, 0)}`]
      ]
    };
  }
});