window.WPP_AI_GUESS.register("V5", "16981", "SMSG", "OP_4493", {
  opcode: "OP_4493",
  guessedName: "SMSG_STABLE_RESULT",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["Stable Result", ${bytes[off]}]); off += 1;
    return {
      title: "SMSG_STABLE_RESULT [4493 / 0x118D] (V5 / Build 16981 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
