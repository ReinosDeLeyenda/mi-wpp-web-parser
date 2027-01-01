window.WPP_AI_GUESS.register("V4", "14545", "SMSG", "OP_23803", {
  opcode: "OP_23803",
  guessedName: "SMSG_CAMERA_SHAKE",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["SpellEffectCameraShakes ID", ${readI32(bytes, off)}]); off += 4;
    if (off + 4 > bytes.length) return null;
    fields.push(["Sound ID", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_CAMERA_SHAKE [23803 / 0x5CFB] (V4 / Build 14545 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
