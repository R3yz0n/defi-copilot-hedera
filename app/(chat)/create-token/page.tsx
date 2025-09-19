import { CreateTokenForm } from '@/components/create-token-form';

export default function CreateTokenPage() {
  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold mb-2">Create Token</h1>
          <p className="text-muted-foreground">
            Deploy your own ERC-20 token on the Hedera network using the
            GenericERC20 contract
          </p>
        </div>

        <CreateTokenForm />
      </div>
    </div>
  );
}
