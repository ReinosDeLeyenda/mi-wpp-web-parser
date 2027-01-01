window.WPP_AI_GUESS.register("V5", "18291", "SMSG", "OP_2817", {
  opcode: "OP_2817",
  guessedName: "SMSG_TRIGGER_CINEMATIC",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["CinematicID", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_TRIGGER_CINEMATIC [2817 / 0x0B01] (V5 / Build 18291 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
