window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_3573", {
  opcode: "OP_3573",
  parse(bytes) {
    return {
      title: "CMSG_UI_TIME_REQUEST [3573 / 0x0DF5] (V4 / Build 15211)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: bytes.length > 0 ? [["State / Flag (Uint8)", `${bytes[0]}`]] : [["Payload", "Empty (0 bytes)"]]
    };
  }
});