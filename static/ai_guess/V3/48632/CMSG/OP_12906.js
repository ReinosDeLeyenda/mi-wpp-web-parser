window.WPP_AI_GUESS.register("V3", "48632", "CMSG", "OP_12906", {
  opcode: "OP_12906",
  guessedName: "CMSG_PING",
  parse(bytes) {
    if (bytes.length < 8) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    return {
      title: "CMSG_PING [12906] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Sequence / ID", `${readU32(bytes, 0)}`],
        ["Latency / Value", `${readU32(bytes, 4)}`]
      ]
    };
  }
});
