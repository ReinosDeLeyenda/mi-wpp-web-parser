window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_19761", {
  opcode: "OP_19761",
  parse(bytes) {
    return {
      title: "CMSG_CONFIRM_RESPEC_WIPE [19761 / 0x4D31] (V4 / Build 15211)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: bytes.length > 0 ? [["State / Flag (Uint8)", `${bytes[0]}`]] : [["Payload", "Empty (0 bytes)"]]
    };
  }
});