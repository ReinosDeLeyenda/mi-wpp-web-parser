window.WPP_AI_GUESS.register("V3", "48632", "CMSG", "OP_12687", {
  opcode: "OP_12687",
  guessedName: "CMSG_CAST_SPELL",
  parse(bytes) {
    if (bytes.length < 20) return null;
    const { readU32, readGuid128 } = window.WPP_AI_GUESS.helpers;
    const castGuid = readGuid128(bytes, 0);
    const spellId = castGuid && castGuid.offset + 5 <= bytes.length ? readU32(bytes, castGuid.offset + 1) : 0;
    return {
      title: "CMSG_CAST_SPELL [12687 / 0x318F] (V3 Classic / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Cast GUID", castGuid ? castGuid.formatted : "Unknown"],
        ["Spell ID", `${spellId}`]
      ]
    };
  }
});