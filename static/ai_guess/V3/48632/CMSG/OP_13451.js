window.WPP_AI_GUESS.register("V3", "48632", "CMSG", "OP_13451", {
  opcode: "OP_13451",
  guessedName: "CMSG_CAST_SPELL",
  parse(bytes) {
    const { readU32, readPackedGuid128 } = window.WPP_AI_GUESS.helpers;
    const g = readPackedGuid128(bytes, 0);
    return {
      title: "CMSG_CAST_SPELL [13451] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Primary GUID / Header", g ? g.formatted : `Uint32: ${readU32(bytes, 0)}`],
        ["Payload Size", `${bytes.length} bytes`]
      ]
    };
  }
});
