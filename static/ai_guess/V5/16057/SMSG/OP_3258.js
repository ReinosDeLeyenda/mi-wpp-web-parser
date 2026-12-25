window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3258", {
  opcode: "OP_3258",
  parse(bytes) {
    if (bytes.length < 10) return null;
    const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
    const guid = readPackedGuid(bytes, 0);
    if (!guid) return null;
    const val1 = guid.offset + 4 <= bytes.length ? readU32(bytes, guid.offset) : 0;
    const val2 = guid.offset + 8 <= bytes.length ? readU32(bytes, guid.offset + 4) : 0;
    return {
      title: "SMSG_INITIAL_SETUP [3258 / 0x0CBA] (V5 / Build 16057)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Object GUID", guid.formatted],
        ["State / Flags", `${val1}`],
        ["Parameter", `${val2}`]
      ]
    };
  }
});