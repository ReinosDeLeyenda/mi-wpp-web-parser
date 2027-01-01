window.WPP_AI_GUESS.register("V4", "13329", "SMSG", "OP_65427", {
  opcode: "OP_65427",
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
      title: "SMSG_CAMERA_SHAKE [65427 / 0xFF93] (V4 / Build 13329 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
