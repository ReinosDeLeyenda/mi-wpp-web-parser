window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_12361", {
  opcode: "OP_12361",
  guessedName: "SMSG_AUTH_CHALLENGE",
  parse(bytes) {
    if (bytes.length < 32) return null;
    const dosHex = Array.from(bytes.slice(0, 16)).map(b => b.toString(16).toUpperCase().padStart(2, "0")).join(" ");
    const chalHex = Array.from(bytes.slice(16, 32)).map(b => b.toString(16).toUpperCase().padStart(2, "0")).join(" ");
    return {
      title: "SMSG_AUTH_CHALLENGE [12361 / 0x3049] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["DosChallenge (first 16B)", dosHex],
        ["Challenge Seed (16B)", chalHex],
        ["DosZeroBits (last byte)", `0x${bytes[bytes.length - 1].toString(16).toUpperCase()}`]
      ]
    };
  }
});