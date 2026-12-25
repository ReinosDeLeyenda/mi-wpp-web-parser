window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_19729", {
  opcode: "OP_19729",
  parse(bytes) {
    return {
      title: "SMSG_LOGOUT_COMPLETE [19729 / 0x4D11] (V4 / Build 15211)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: bytes.length > 0 ? [["State / Flag (Uint8)", `${bytes[0]}`]] : [["Payload", "Empty (0 bytes)"]]
    };
  }
});