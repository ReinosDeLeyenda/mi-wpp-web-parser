window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_9721", {
  opcode: "OP_9721",
  guessedName: "SMSG_PET_GUIDS",
  parse(bytes) {
    if (bytes.length < 18) return null;
    const { readGuid128 } = window.WPP_AI_GUESS.helpers;
    const pet = readGuid128(bytes, 0);
    const owner = pet ? readGuid128(bytes, pet.offset) : null;
    return {
      title: "SMSG_PET_GUIDS [9721 / 0x25F9] (V3 Classic / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Pet GUID", pet ? pet.formatted : "Unknown"],
        ["Owner GUID", owner ? owner.formatted : "Unknown"]
      ]
    };
  }
});