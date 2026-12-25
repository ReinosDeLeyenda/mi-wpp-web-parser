window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2442", {
  opcode: "OP_2442",
  guessedName: "SMSG_FLIGHT_SPLINE_SYNC",
  parse(bytes) {
    if (bytes.length < 12) return null;
    const { readF32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
    const guid = readPackedGuid(bytes, 0); if (!guid) return null;
    const syncVal = guid.offset + 4 <= bytes.length ? readF32(bytes, guid.offset).toFixed(4) : "0";
    return {
      title: "SMSG_FLIGHT_SPLINE_SYNC [2442 / 0x098A] (V5 / Build 16057)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Unit GUID", guid.formatted],
        ["Spline Sync Float", `${syncVal}`]
      ]
    };
  }
});