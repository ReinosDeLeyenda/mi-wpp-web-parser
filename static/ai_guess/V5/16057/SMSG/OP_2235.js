window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2235", {
  opcode: "OP_2235",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    const flag = bytes[0];
    const fields = [["Combat State Flag", `${flag}`]];
    if (bytes.length >= 5) {
      const extra = readU32(bytes, 1);
      fields.push(["Extra Uint32", `${extra} (0x${extra.toString(16).toUpperCase().padStart(8, "0")})`]);
    }
    return {
      title: "SMSG_CANCEL_COMBAT [2235 / 0x08BB] (V5 / Build 16057)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields
    };
  }
});