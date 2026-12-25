window.WPP_AI_GUESS.register("V3", "49345", "SMSG", "OP_10116", {
  opcode: "OP_10116",
  parse(bytes) {
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    const v0 = bytes.length >= 4 ? readU32(bytes, 0) : (bytes.length > 0 ? bytes[0] : 0);
    return {
      title: "SMSG_UPDATE_ACCOUNT_DATA_COMPLETE [10116] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Payload Size", `${bytes.length} bytes`],
        ["Value / ID", `${v0} (0x${v0.toString(16).toUpperCase()})`]
      ]
    };
  }
});