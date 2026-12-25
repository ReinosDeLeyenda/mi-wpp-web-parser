window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2732", {
  opcode: "OP_2732",
  guessedName: "SMSG_QUESTGIVER_STATUS",
  parse(bytes) {
    if (bytes.length < 5) return null;
    const { readPackedGuid } = window.WPP_AI_GUESS.helpers;
    const guid = readPackedGuid(bytes, 0); if (!guid) return null;
    const status = guid.offset < bytes.length ? bytes[guid.offset] : 0;
    return {
      title: "SMSG_QUESTGIVER_STATUS [2732 / 0x0AAC] (V5 / Build 16057)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Questgiver GUID", guid.formatted],
        ["Dialog Status", `${status}`]
      ]
    };
  }
});