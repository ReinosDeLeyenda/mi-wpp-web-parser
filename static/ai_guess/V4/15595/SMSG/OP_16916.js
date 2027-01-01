window.WPP_AI_GUESS.register("V4", "15595", "SMSG", "OP_16916", {
  opcode: "OP_16916",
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
      title: "SMSG_CAMERA_SHAKE [16916 / 0x4214] (V4 / Build 15595 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
