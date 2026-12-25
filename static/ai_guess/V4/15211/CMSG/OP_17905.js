window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_17905", {
  opcode: "OP_17905",
  parse(bytes) {
    return {
      title: "CMSG_CANCEL_TRADE [17905 / 0x45F1] (V4 / Build 15211)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: bytes.length > 0 ? [["State / Flag (Uint8)", `${bytes[0]}`]] : [["Payload", "Empty (0 bytes)"]]
    };
  }
});