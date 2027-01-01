window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_3264", {
  opcode: "OP_3264",
  guessedName: "SMSG_MOVE_UPDATE_PITCH_RATE",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Speed", ${readF32(bytes, off).toFixed(4)}]); off += 4;
    return {
      title: "SMSG_MOVE_UPDATE_PITCH_RATE [3264 / 0x0CC0] (V4 / Build 15211 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
