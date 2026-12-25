window.WPP_AI_GUESS.register("V3", "49345", "SMSG", "OP_12366", {
  opcode: "OP_12366",
  parse(bytes) {
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    return {
      title: "SMSG_PONG / SYNC_RESPONSE [12366 / 0x304E] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Sequence / Response", `${readU32(bytes, 0)}`]]
    };
  }
});