window.WPP_AI_GUESS.register("V4", "13596", "SMSG", "OP_8392", {
  opcode: "OP_8392",
  guessedName: "SMSG_TRIGGER_MOVIE",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["CinematicID", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_TRIGGER_MOVIE [8392 / 0x20C8] (V4 / Build 13596 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
