window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_19825", {
  opcode: "OP_19825",
  parse(bytes) {
    if (bytes.length < 16) return null;
    const { readU32, readI32 } = window.WPP_AI_GUESS.helpers;
    return {
      title: "CMSG_ACTION_QUERY [19825 / 0x4D71] (V4 / Build 15211)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Param 1 (Uint32)", `${readU32(bytes, 0)}`],
        ["Param 2 (Int32)", `${readI32(bytes, 4)}`],
        ["Param 3 / 4", `${readU32(bytes, 8)} / ${readU32(bytes, 12)}`]
      ]
    };
  }
});