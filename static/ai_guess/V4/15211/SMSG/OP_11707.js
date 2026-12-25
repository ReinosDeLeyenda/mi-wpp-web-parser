window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_11707", {
  opcode: "OP_11707",
  parse(bytes) {
    return {
      title: "SMSG_RESPEC_WIPE_CONFIRM [11707 / 0x2DBB] (V4 / Build 15211)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: bytes.length > 0 ? [["State / Flag (Uint8)", `${bytes[0]}`]] : [["Payload", "Empty (0 bytes)"]]
    };
  }
});