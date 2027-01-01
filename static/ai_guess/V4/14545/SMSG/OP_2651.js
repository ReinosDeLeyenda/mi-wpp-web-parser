window.WPP_AI_GUESS.register("V4", "14545", "SMSG", "OP_2651", {
  opcode: "OP_2651",
  guessedName: "SMSG_STABLE_RESULT",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["Stable Result", ${bytes[off]}]); off += 1;
    return {
      title: "SMSG_STABLE_RESULT [2651 / 0x0A5B] (V4 / Build 14545 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
