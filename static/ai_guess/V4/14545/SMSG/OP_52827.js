window.WPP_AI_GUESS.register("V4", "14545", "SMSG", "OP_52827", {
  opcode: "OP_52827",
  guessedName: "SMSG_TRIGGER_CINEMATIC",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["CinematicID", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_TRIGGER_CINEMATIC [52827 / 0xCE5B] (V4 / Build 14545 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
