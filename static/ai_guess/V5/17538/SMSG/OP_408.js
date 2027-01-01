window.WPP_AI_GUESS.register("V5", "17538", "SMSG", "OP_408", {
  opcode: "OP_408",
  guessedName: "SMSG_TRIGGER_CINEMATIC",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["CinematicID", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_TRIGGER_CINEMATIC [408 / 0x0198] (V5 / Build 17538 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
