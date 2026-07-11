// One-off: raw scan is flat-shaded triangle soup, so weld/simplify no-op.
// Strip normals -> weld -> simplify hard -> smooth normals -> meshopt.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { weld, simplify, normals, prune, meshopt } from '@gltf-transform/functions';
import { MeshoptSimplifier, MeshoptEncoder } from 'meshoptimizer';

const [src, dst, ratio = '0.08', error = '0.01'] = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'meshopt.encoder': MeshoptEncoder,
});

const doc = await io.read(src);
for (const mesh of doc.getRoot().listMeshes())
  for (const prim of mesh.listPrimitives()) prim.setAttribute('NORMAL', null);

await doc.transform(
  weld(),
  simplify({ simplifier: MeshoptSimplifier, ratio: Number(ratio), error: Number(error) }),
  normals({ overwrite: true }),
  prune(),
  meshopt({ encoder: MeshoptEncoder, level: 'medium' }),
);
await io.write(dst, doc);
console.log('written', dst);
