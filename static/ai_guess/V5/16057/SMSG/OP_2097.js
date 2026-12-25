window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2097", {
  opcode: "OP_2097",
  guessedName: "SMSG_AURA_POINTS_DEPLETED",
  parse(bytes) {
    if (bytes.length < 10) return null;
    const { readU32, readI32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
    const guid = readPackedGuid(bytes, 0); if (!guid) return null;
    const val1 = guid.offset + 4 <= bytes.length ? readU32(bytes, guid.offset) : 0;
    const val2 = guid.offset + 8 <= bytes.length ? readI32(bytes, guid.offset + 4) : 0;
    return {
      title: "SMSG_AURA_POINTS_DEPLETED [2097 / 0x0831] (V5 / Build 16057)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Unit GUID", guid.formatted],
        ["Value 1 / Value 2", `${val1} / ${val2}`]
      ]
    };
  }
});