window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_2049", {
  opcode: "OP_2049",
  parse(bytes) {
    return {
      title: "CMSG_REQUEST_ACCOUNT_DATA [2049 / 0x0801] (V4 / Build 15211)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: bytes.length > 0 ? [["State / Flag (Uint8)", `${bytes[0]}`]] : [["Payload", "Empty (0 bytes)"]]
    };
  }
});