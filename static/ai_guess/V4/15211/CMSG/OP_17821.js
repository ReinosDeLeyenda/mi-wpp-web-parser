window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_17821", {
  opcode: "OP_17821",
  parse(bytes) {
    return {
      title: "CMSG_LOGOUT_REQUEST [17821 / 0x459D] (V4 / Build 15211)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: bytes.length > 0 ? [["State / Flag (Uint8)", `${bytes[0]}`]] : [["Payload", "Empty (0 bytes)"]]
    };
  }
});