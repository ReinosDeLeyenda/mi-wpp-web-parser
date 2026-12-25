window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_2321", {
  opcode: "OP_2321",
  parse(bytes) {
    if (bytes.length < 14) return null;
    const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
    const castCount = bytes[0];
    const spellId = readU32(bytes, 1);
    const targetFlags = readU32(bytes, 10);
    const fields = [
      ["Cast Count", `${castCount}`],
      ["Spell ID", `${spellId}`],
      ["Target Flags", `0x${targetFlags.toString(16).toUpperCase()} (${targetFlags})`]
    ];
    if ((targetFlags & 0x2) && bytes.length > 14) {
      const tg = readPackedGuid(bytes, 14);
      if (tg) fields.push(["Target GUID", tg.formatted]);
    }
    return {
      title: "CMSG_CAST_SPELL [2321 / 0x0911] (V5 / Build 16057)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields
    };
  }
});