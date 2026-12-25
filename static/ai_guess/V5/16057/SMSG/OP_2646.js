window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2646", {
  opcode: "OP_2646",
  guessedName: "SMSG_CANCEL_AUTO_REPEAT",
  parse(bytes) {
    if (bytes.length < 5) return null;
    const { readPackedGuid } = window.WPP_AI_GUESS.helpers;
    const guid = readPackedGuid(bytes, 0); if (!guid) return null;
    return {
      title: "SMSG_CANCEL_AUTO_REPEAT [2646 / 0x0A56] (V5 / Build 16057)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Unit GUID", guid.formatted]]
    };
  }
});