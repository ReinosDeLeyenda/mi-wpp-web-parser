window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_10897", {
  opcode: "OP_10897",
  guessedName: "SMSG_THREAT_UPDATE",
  parse(bytes) {
    const { readU32, readPackedGuid128 } = window.WPP_AI_GUESS.helpers;
    const g = readPackedGuid128(bytes, 0);
    return {
      title: "SMSG_THREAT_UPDATE [10897] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Primary GUID / Header", g ? g.formatted : `Uint32: ${readU32(bytes, 0)}`],
        ["Payload Size", `${bytes.length} bytes`]
      ]
    };
  }
});
