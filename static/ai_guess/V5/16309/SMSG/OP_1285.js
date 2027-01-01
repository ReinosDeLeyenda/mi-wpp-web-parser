window.WPP_AI_GUESS.register("V5", "16309", "SMSG", "OP_1285", {
  opcode: "OP_1285",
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
      title: "SMSG_CAMERA_SHAKE [1285 / 0x0505] (V5 / Build 16309 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
