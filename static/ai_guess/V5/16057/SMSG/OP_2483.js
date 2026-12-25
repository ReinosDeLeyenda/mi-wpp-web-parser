window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2483", {
  opcode: "OP_2483",
  guessedName: "SMSG_AI_REACTION",
  parse(bytes) {
    if (bytes.length < 5) return null;
    const { readPackedGuid } = window.WPP_AI_GUESS.helpers;
    const guid = readPackedGuid(bytes, 0); if (!guid) return null;
    const reaction = guid.offset < bytes.length ? bytes[guid.offset] : 0;
    return {
      title: "SMSG_AI_REACTION [2483 / 0x09B3] (V5 / Build 16057)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Creature GUID", guid.formatted],
        ["Reaction ID", `${reaction}`]
      ]
    };
  }
});