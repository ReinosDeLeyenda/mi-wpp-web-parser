window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_294", {
  opcode: "OP_294",
  parse(bytes) {
    if (bytes.length < 4) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    return {
      title: "OP_294 [0x0126 - CMSG Query/Ack] (V5 / Build 16057)",
      consumed: `4 / ${bytes.length} bytes`,
      fields: [["Param / ID (Uint32)", `${readU32(bytes, 0)}`]]
    };
  }
});
